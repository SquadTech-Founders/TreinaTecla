<script setup lang="ts">
// Um módulo na Jornada (tela 06 dos mockups): dominado, o da vez (com as teclas e os
// botões), à espera da aula ou trancado.
import { computed } from 'vue'

import type { Etapa } from '@/api/etapas'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CarimbosDias from '@/components/base/CarimbosDias.vue'
import { useAgora } from '@/composables/useAgora'
import { carimbosDosDias, proximoDia } from '@/curso/dias'
import type { SituacaoModulo } from '@/curso/modulos'
import { recuperacaoDe } from '@/curso/recuperacao'
import { formatarPrecisao } from '@/formatos'
import {
  avancoDaEtapa,
  classificarTecla,
  diaDoAluno,
  nomeTecla,
  teclasParaRecuperar,
  type ContextoMotor,
  type EstadoTecla,
} from '@/motor'
import { ehTreino } from '@/progresso/formato'
import { useProgressoStore } from '@/stores/progresso'

const props = defineProps<{
  ctx: ContextoMotor
  etapa: Etapa
  situacao: SituacaoModulo
  /** A frase do módulo que ainda não abriu. */
  recado: string
  /** O próximo passo do aluno é este módulo: o botão dele é o roxo. */
  principal: boolean
}>()

const TEXTOS = {
  voceTaAqui: 'Você tá aqui',
  teclas: 'Teclas do módulo:',
  comecarAula: 'Começar a aula',
  continuarAula: 'Continuar a aula',
  treinar: 'Continuar treino',
  primeiroTreino: 'Começar o treino',
  teste: 'Fazer o teste',
  testeDepois: 'O teste libera de novo depois de uma rodada de treino.',
  testeDepoisDosDois: (recuperacao: string) =>
    `O teste libera de novo depois de uma rodada de treino e da ${recuperacao}.`,
  testeDepoisDela: (recuperacao: string) => `Falta a ${recuperacao}, e o teste libera de novo.`,
  recuperar: 'Fazer a recuperação',
  reverAula: 'Rever a aula',
  treinarDeNovo: 'Treinar de novo',
  emBreve: 'Chegou a vez dele! A aula fica pronta na próxima versão.',
}

const ESTADO_EM_TEXTO: Readonly<Record<EstadoTecla, string>> = {
  aquisicao: 'ainda aprendendo',
  desenvolvimento: 'quase lá',
  estavel: 'boa',
  consolidada: 'dominada',
  recuperacao: 'precisa de atenção',
}

const progresso = useProgressoStore()
const agora = useAgora()

const avanco = computed(() =>
  avancoDaEtapa(
    props.etapa,
    progresso.aluno.etapas[props.etapa.id]?.sessoesQualificadas ?? [],
    diaDoAluno(props.ctx, agora.value),
  ),
)
const testes = computed(() => {
  const pedidos = props.etapa.sessoesNecessarias
  // Passou em mais testes que o pedido, mas em poucos dias: não vira "3 de 2"
  const feitos = Math.min(avanco.value.testes, pedidos)
  return {
    pedidos,
    fracao: feitos / pedidos,
    texto: `${feitos} de ${pedidos} testes aprovados`,
  }
})
/** Só nos módulos que pedem dias diferentes: entram no lugar da barra. */
const carimbos = computed(() =>
  props.etapa.diasNecessarios > 1 ? carimbosDosDias(props.ctx, avanco.value, agora.value) : null,
)
const aula = computed(() => progresso.aulas[props.etapa.id])
const treinou = computed(() =>
  progresso.sessoes.some((s) => ehTreino(s) && s.etapaId === props.etapa.id),
)

const indice = computed(() => props.ctx.etapas.indexOf(props.etapa))
/** Reprovou no último teste: o que falta para ele liberar. O próximo passo é o primeiro. */
const caminho = computed(() => progresso.caminhoDeVolta(props.ctx, indice.value))
const faltaRecuperacao = computed(() => caminho.value[0] === 'recuperacao')
const testeDepois = computed(() => {
  if (!caminho.value.includes('recuperacao')) return TEXTOS.testeDepois
  const nome = recuperacaoDe(teclasParaRecuperar(props.ctx, progresso.aluno, indice.value))
  return faltaRecuperacao.value ? TEXTOS.testeDepoisDela(nome) : TEXTOS.testeDepoisDosDois(nome)
})

/** Cada tecla nova com a precisão atual e a cor do estado dela. */
const teclas = computed(() =>
  props.etapa.teclasNovas.map((tecla) => {
    const metrica = progresso.aluno.unidades[tecla]
    const estado = classificarTecla(props.ctx, progresso.aluno, tecla)
    return {
      tecla,
      nome: nomeTecla(tecla),
      precisao: metrica ? formatarPrecisao(metrica.precisao) : '—',
      classe: metrica ? estado : 'nova',
      leitura: metrica ? ESTADO_EM_TEXTO[estado] : 'ainda não treinou',
    }
  }),
)
</script>

<template>
  <li class="modulo" :class="[situacao, { principal }]">
    <div class="linha">
      <span class="selo" aria-hidden="true">
        <svg
          v-if="situacao === 'dominada'"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.6"
        >
          <path d="M5 12l5 5 9-10" />
        </svg>
        <svg
          v-else-if="situacao === 'trancada'"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        <template v-else>{{ etapa.modulo }}</template>
      </span>
      <div class="sobre">
        <h2>{{ etapa.nome }}</h2>
        <p v-if="situacao === 'dominada'">
          Dominado · {{ testes.pedidos }} de {{ testes.pedidos }} testes aprovados
        </p>
        <p v-else-if="situacao === 'atual'">{{ TEXTOS.voceTaAqui }} · {{ testes.texto }}</p>
        <p v-else-if="situacao === 'em-breve'">{{ TEXTOS.emBreve }}</p>
        <p v-else>{{ recado }}</p>
      </div>
      <div v-if="situacao === 'dominada'" class="botoes">
        <BotaoAcao
          :to="{ name: 'treino', query: { modulo: etapa.modulo } }"
          variante="secundario"
          :aria-label="`${TEXTOS.treinarDeNovo}: Módulo ${etapa.modulo}`"
        >
          {{ TEXTOS.treinarDeNovo }}
        </BotaoAcao>
        <RouterLink
          :to="{ name: 'aula', query: { modulo: etapa.modulo } }"
          class="rever"
          :aria-label="`${TEXTOS.reverAula}: Módulo ${etapa.modulo}`"
        >
          {{ TEXTOS.reverAula }}
        </RouterLink>
      </div>
    </div>

    <template v-if="situacao === 'atual'">
      <template v-if="carimbos">
        <CarimbosDias :carimbos="carimbos" />
        <p v-if="avanco.esperaOutroDia" class="espera">
          O teste de hoje já contou. O próximo que conta é {{ proximoDia(ctx, agora) }}.
        </p>
      </template>
      <div v-else class="trilho" aria-hidden="true">
        <div :style="{ width: `${100 * testes.fracao}%` }"></div>
      </div>
      <ul v-if="teclas.length > 0" class="teclas" :aria-label="TEXTOS.teclas">
        <li class="rotulo" aria-hidden="true">{{ TEXTOS.teclas }}</li>
        <li v-for="t in teclas" :key="t.tecla" class="tecla" :class="t.classe">
          {{ t.nome }} {{ t.precisao }}
          <span class="so-leitor">({{ t.leitura }})</span>
        </li>
      </ul>
      <div class="botoes">
        <template v-if="aula?.concluida">
          <BotaoAcao
            v-if="faltaRecuperacao"
            :to="{ name: 'recuperacao' }"
            :variante="principal ? 'primario' : 'secundario'"
          >
            {{ TEXTOS.recuperar }}
          </BotaoAcao>
          <BotaoAcao
            :to="{ name: 'treino' }"
            :variante="principal && !faltaRecuperacao ? 'primario' : 'secundario'"
          >
            {{ treinou ? TEXTOS.treinar : TEXTOS.primeiroTreino }}
          </BotaoAcao>
          <p v-if="caminho.length > 0">{{ testeDepois }}</p>
          <BotaoAcao v-else :to="{ name: 'teste' }" variante="secundario">
            {{ TEXTOS.teste }}
          </BotaoAcao>
          <RouterLink :to="{ name: 'aula' }" class="rever">{{ TEXTOS.reverAula }}</RouterLink>
        </template>
        <BotaoAcao v-else :to="{ name: 'aula' }" :variante="principal ? 'primario' : 'secundario'">
          {{ aula ? TEXTOS.continuarAula : TEXTOS.comecarAula }}
        </BotaoAcao>
      </div>
    </template>
  </li>
</template>

<style scoped>
.modulo {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px 20px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.modulo.principal {
  padding: 20px;
  border: 2px solid var(--roxo);
}

.trancada,
.em-breve {
  border-style: dashed;
  background: transparent;
}

.linha {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
}

.selo {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: var(--raio-m);
  background: var(--painel2);
  color: var(--texto2);
  font-family: var(--fonte-titulo);
  font-size: 18px;
  font-weight: 700;
}

.atual .selo {
  background: var(--roxo-botao);
  color: var(--texto-no-roxo);
}

.dominada .selo {
  background: var(--sucesso-fundo);
  color: var(--sucesso);
}

.selo svg {
  width: 22px;
  height: 22px;
}

.sobre {
  flex: 1 1 200px;
  min-width: 0;
}

h2 {
  margin: 0;
  font-family: var(--fonte-texto);
  font-size: 16px;
}

p {
  margin: 0;
  color: var(--texto2);
  font-size: 14px;
  line-height: 1.5;
}

.sobre p {
  margin-top: 3px;
}

.trilho {
  height: 8px;
  border-radius: 6px;
  background: var(--painel2);
}

.trilho div {
  height: 100%;
  border-radius: 6px;
  background: var(--roxo);
}

.teclas {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 13px;
}

.rotulo {
  color: var(--texto2);
}

.tecla {
  padding: 5px 10px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-p);
  font-family: var(--fonte-digitacao);
  font-weight: 700;
}

.tecla.aquisicao {
  border-color: var(--erro);
}

.tecla.recuperacao {
  border-color: var(--laranja);
}

.tecla.desenvolvimento {
  border-color: var(--aviso);
}

.tecla.estavel {
  border-color: var(--info);
}

.tecla.consolidada {
  border-color: var(--sucesso);
}

.botoes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.rever {
  padding: 10px 8px;
  font-size: 15px;
  font-weight: 700;
}
</style>

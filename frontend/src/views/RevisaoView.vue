<script setup lang="ts">
// Revisão de um módulo dominado (doc 01, seção 10): a checagem curta que diz se a mão ainda
// lembra. Passou, sobe um degrau da escada; não passou, desce um, treina e tenta de novo.
//
// É feita sem teclado na tela. Pedir ajuda não reprova: a revisão vira prática, a escada não
// mexe, e dá para fazer outra em seguida. Como o teste, não tem botão Pausar.
import { computed, ref, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AvisoApi from '@/components/AvisoApi.vue'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CaixaAviso from '@/components/base/CaixaAviso.vue'
import ResultadoRevisao from '@/components/resultado/ResultadoRevisao.vue'
import AreaTreino from '@/components/treino/AreaTreino.vue'
import CabecalhoTreino from '@/components/treino/CabecalhoTreino.vue'
import { useCurso } from '@/composables/useCurso'
import { recuperacaoDe } from '@/curso/recuperacao'
import { emDias, oQueRevisar } from '@/curso/revisao'
import { palavrasLiberadas } from '@/curso/vocabulario'
import { formatarPpm, formatarPrecisao, NOME_DA_AJUDA } from '@/formatos'
import {
  degrauDaRevisao,
  diaDoAluno,
  gerarExercicio,
  metaPpmDaRevisao,
  revisoesPendentes,
  teclasAte,
  teclasParaRecuperar,
  type Conteudo,
  type Evento,
  type ResultadoRevisao as Resultado,
} from '@/motor'
import { useProgressoStore } from '@/stores/progresso'

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  desistir: 'Desistir',
  jornada: 'Jornada',
  carregando: 'Montando a sua revisão… \u23F3',
  vale: 'Vale um degrau',
  manutencao: 'manutenção',
  ajuda: 'Ajuda:',
  precisao: 'Precisão mínima',
  velocidade: 'Velocidade',
  regras:
    'Passou, sobe um degrau. Não passou, desce um só. Se pedir ajuda, vira prática e não conta.',
  pediuAjuda:
    'Você pediu ajuda, então esta virou prática: a escada não sobe nem desce. Dá pra terminar ou desistir e começar outra.',
  treinoTitulo: 'Primeiro, uma rodada de treino',
  treino:
    'A última revisão não passou. Uma rodada já puxa as teclas mais fracas, e a revisão libera de novo.',
  treinar: 'Fazer uma rodada de treino',
  recuperacaoTitulo: (recuperacao: string) => `Primeiro, a ${recuperacao}`,
  recuperacao:
    'A última revisão não passou. É um treino curtinho, só com o que tá te travando, e a revisão libera de novo.',
  recuperar: 'Fazer a recuperação',
}

const route = useRoute()
const router = useRouter()
const progresso = useProgressoStore()
const { situacao, ctx, vocabulario, carregar } = useCurso(abrir)

/** 'antes': precisa treinar primeiro · 'digitando' · 'fim': o resultado. */
const fase = ref<'antes' | 'digitando' | 'fim'>('antes')
/** O módulo em revisão (índice no catálogo). */
const indice = ref(0)
const etapa = computed(() => ctx.value.etapas[indice.value])
const liberadas = computed(() => teclasAte(ctx.value, indice.value))
const ajuda = computed(() => ctx.value.config.AJUDA_NA_REVISAO)
const pediuAjuda = ref(false)

const chave = ref(0)
const conteudo = shallowRef<Conteudo>({ texto: '', itens: [] })
const feitos = ref(0)
const total = computed(() => [...conteudo.value.texto].length)
const resultado = shallowRef<Resultado | null>(null)
const gravando = ref(false)

const titulo = computed(() => {
  const nome = fase.value === 'fim' ? 'Resultado da revisão' : 'Revisão'
  return etapa.value ? `${nome} · ${oQueRevisar(etapa.value).slice(2)}` : nome
})

/** "Degrau: 7 dias" */
const degrau = computed(() => {
  const revisao = etapa.value && progresso.aluno.etapas[etapa.value.id]?.revisao
  const dias = revisao && ctx.value.config.INTERVALOS_REVISAO[degrauDaRevisao(revisao)]
  return dias ? emDias(dias) : TEXTOS.manutencao
})

/** O que vem antes da nova tentativa: a recuperação ou, sem tecla fraca, uma rodada normal. */
const antes = computed(() => {
  const fracas = teclasParaRecuperar(ctx.value, progresso.aluno, indice.value)
  if (fracas.length === 0) {
    const { treinoTitulo: titulo, treino: texto, treinar: botao } = TEXTOS
    return { titulo, texto, botao, rota: 'treino' }
  }
  const titulo = TEXTOS.recuperacaoTitulo(recuperacaoDe(fracas))
  return { titulo, texto: TEXTOS.recuperacao, botao: TEXTOS.recuperar, rota: 'recuperacao' }
})

/**
 * Qual revisão abrir: a do módulo que o endereço pede (?modulo=5) ou a primeira vencida.
 * Nenhuma vencida: não há o que fazer aqui.
 */
function abrir() {
  const pendentes = revisoesPendentes(ctx.value, progresso.aluno, diaDoAluno(ctx.value))
  const pedida = pendentes.find(
    (p) => String(ctx.value.etapas[p.indice]?.modulo) === route.query.modulo,
  )
  const escolhida = pedida ?? pendentes[0]
  if (!escolhida) {
    router.replace({ name: 'jornada' })
    return false
  }
  indice.value = escolhida.indice
  if (!progresso.precisaTreinarParaRevisar(escolhida.etapaId)) comecar()
  return true
}

function comecar() {
  // O gerador do treino: puxa o que anda mais fraco e garante um mínimo de cada tecla
  conteudo.value = gerarExercicio(
    ctx.value,
    progresso.aluno,
    palavrasLiberadas(vocabulario.value, liberadas.value),
    { teclas: liberadas.value },
  )
  pediuAjuda.value = false
  feitos.value = 0
  resultado.value = null
  chave.value++
  fase.value = 'digitando'
}

function digitou(eventos: readonly Evento[]) {
  feitos.value = eventos.filter((evento) => evento.digitado === evento.esperado).length
}

function terminar(eventos: readonly Evento[]) {
  resultado.value = progresso.salvarRevisao(ctx.value, eventos, {
    indice: indice.value,
    usouAjuda: pediuAjuda.value,
  })
  if (resultado.value) fase.value = 'fim'
  else router.replace({ name: 'jornada' }) // o progresso foi apagado em outra aba
}
</script>

<template>
  <div>
    <CabecalhoTreino
      :titulo="titulo"
      :sair="fase === 'digitando' ? TEXTOS.desistir : TEXTOS.jornada"
      :gravando="gravando"
      :em-rodada="false"
      :comecou="feitos > 0"
    />

    <div class="teste">
      <p v-if="situacao === 'carregando'" class="nota" role="status">{{ TEXTOS.carregando }}</p>
      <AvisoApi v-else-if="situacao === 'erro'" @tentar="carregar" />

      <ResultadoRevisao
        v-else-if="fase === 'fim' && resultado && etapa"
        :resultado="resultado"
        :ctx="ctx"
        :etapa="etapa"
        :usou-ajuda="pediuAjuda"
        @de-novo="comecar"
      />

      <CaixaAviso v-else-if="fase === 'antes'" :titulo="antes.titulo" tag-titulo="h2">
        <template #icone>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l3 2M9 2h6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </template>
        {{ antes.texto }}
        <template #acoes>
          <BotaoAcao :to="{ name: antes.rota, query: { modulo: etapa?.modulo } }">
            {{ antes.botao }}
          </BotaoAcao>
        </template>
      </CaixaAviso>

      <template v-else>
        <div class="barra">
          <span class="selo vale">{{ TEXTOS.vale }}</span>
          <span class="selo">Degrau: {{ degrau }}</span>
          <span class="selo">{{ TEXTOS.ajuda }} {{ NOME_DA_AJUDA[ajuda] }}</span>
          <span class="contador">{{ feitos }} de {{ total }} caracteres</span>
        </div>
        <div
          class="trilho"
          role="progressbar"
          aria-label="Quanto da revisão já foi"
          aria-valuemin="0"
          :aria-valuemax="total"
          :aria-valuenow="feitos"
        >
          <div :style="{ width: `${(100 * feitos) / total}%` }"></div>
        </div>

        <AreaTreino
          :key="chave"
          teste
          :ctx="ctx"
          :conteudo="conteudo"
          :ajuda="ajuda"
          :liberadas="liberadas"
          @digitou="digitou"
          @terminou="terminar"
          @gravando="gravando = $event"
          @pediu-ajuda="pediuAjuda = true"
        />

        <dl v-if="etapa" class="regras">
          <div>
            <dt>{{ TEXTOS.precisao }}</dt>
            <dd>{{ formatarPrecisao(ctx.config.PRECISAO_REVISAO) }}</dd>
          </div>
          <div>
            <dt>{{ TEXTOS.velocidade }}</dt>
            <dd>{{ formatarPpm(metaPpmDaRevisao(ctx, etapa)) }}</dd>
          </div>
        </dl>
        <p class="nota">{{ pediuAjuda ? TEXTOS.pediuAjuda : TEXTOS.regras }}</p>
      </template>
    </div>
  </div>
</template>

<style scoped src="./teste.css"></style>

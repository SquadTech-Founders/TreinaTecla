<script setup lang="ts">
// Tela de treino (tela 09 dos mockups), no formato "linha corrida".
//
// Monta uma rodada com o gerador do motor, entrega para a AreaTreino e, no fim,
// registra a sessão: as teclas fracas desta rodada puxam a próxima. Treino nunca
// aprova (DEC-010).
//
// As palavras são as reais do vocabulário (H10), só as que o módulo já libera.
// O progresso fica salvo neste navegador (H17): fechar e abrir de novo continua de
// onde parou, e o selo "Rodada" conta as rodadas de hoje no módulo.
//
// Antes do primeiro treino vem a aula (P05); depois, o teste fica a um clique (H12a). O
// endereço pode pedir um módulo já dominado (?modulo=1), para treinar de novo (H12b).
import { computed, shallowRef, ref, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AvisoApi from '@/components/AvisoApi.vue'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import EscolhaMaos from '@/components/teclado/EscolhaMaos.vue'
import AreaTreino from '@/components/treino/AreaTreino.vue'
import CabecalhoTreino from '@/components/treino/CabecalhoTreino.vue'
import ResumoRodada from '@/components/treino/ResumoRodada.vue'
import { useAgora } from '@/composables/useAgora'
import { useCurso } from '@/composables/useCurso'
import { proximoDia } from '@/curso/dias'
import { moduloPedido } from '@/curso/modulos'
import { palavrasLiberadas } from '@/curso/vocabulario'
import { formatarPpm, formatarPrecisao, formatarTempo, NOME_DA_AJUDA } from '@/formatos'
import {
  analisarSessao,
  avancoDaEtapa,
  diaDoAluno,
  gerarExercicio,
  nivelDeAjuda,
  revisoesPendentes,
  teclasAte,
  teclasInstaveis,
  type Conteudo,
  type Evento,
  type ResultadoSessao,
} from '@/motor'
import { useProgressoStore } from '@/stores/progresso'

/** Antes disso o PPM ainda pula demais para dizer alguma coisa. */
const MIN_CARACTERES_PPM = 10

// Emoji escritos como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  tituloPadrao: 'Treino',
  carregando: 'Montando o seu treino… \u23F3',
  formato: 'Formato: linha corrida',
  ajuda: 'Ajuda:',
  explicacao:
    'Treino não aprova ninguém: ele te deixa afiado pro teste. Errou? O cursor espera a tecla certa, e o erro fica contado.',
  irProTeste: 'Tô pronto, ir pro teste',
  testeDepois: 'O teste libera de novo no fim desta rodada.',
}

const route = useRoute()
const router = useRouter()
const progresso = useProgressoStore()
const agora = useAgora()
const { situacao, ctx, vocabulario, carregar } = useCurso(abrir)

/** O módulo em treino. Muda só entre uma rodada e outra. */
const indice = ref(0)
const etapa = computed(() => ctx.value.etapas[indice.value])
/**
 * A foto do progresso no começo da rodada. A ajuda e as teclas da rodada saem dela, então
 * não mudam no meio, nem quando outra aba salva alguma coisa.
 */
const estado = shallowRef(progresso.aluno)

/** O número no selo: as rodadas de treino de hoje neste módulo, contando esta. */
const rodada = ref(1)
/** Muda a cada rodada nova, para a AreaTreino começar do zero (o número do selo pode repetir). */
const chaveRodada = ref(0)
const conteudo = shallowRef<Conteudo>({ texto: '', itens: [] })
const eventos = shallowRef<readonly Evento[]>([])
/** Preenchido no fim da rodada: troca a área de treino pelo resumo. */
const resultado = shallowRef<ResultadoSessao | null>(null)
const gravando = ref(false)

const area = useTemplateRef('area')

const titulo = computed(() => {
  return etapa.value ? `${etapa.value.nome} — ${TEXTOS.tituloPadrao}` : TEXTOS.tituloPadrao
})

// Só mudam no fim da rodada, junto com o estado: a ajuda nunca some no meio dela
const ajuda = computed(() => nivelDeAjuda(ctx.value, estado.value, indice.value))
const liberadas = computed(() => teclasAte(ctx.value, indice.value))

/** O caminho para o teste. Módulo já dominado não tem mais teste. */
const teste = computed(() => {
  if (!etapa.value || indice.value !== progresso.aluno.etapaAtual) return undefined
  if (progresso.precisaTreinar(etapa.value.id)) return 'bloqueado'
  const aprovados = progresso.aluno.etapas[etapa.value.id]?.sessoesQualificadas ?? []
  const hoje = diaDoAluno(ctx.value, agora.value)
  if (avancoDaEtapa(etapa.value, aprovados, hoje).esperaOutroDia) return 'espera'
  const instaveis = teclasInstaveis(ctx.value, progresso.aluno, indice.value)
  return instaveis.length === 0 ? 'pronto' : 'liberado'
})

/** O módulo tem revisão esperando: no fim da rodada, o próximo passo é ela. */
const revisao = computed(() => {
  const hoje = diaDoAluno(ctx.value, agora.value)
  const pendentes = revisoesPendentes(ctx.value, progresso.aluno, hoje)
  return pendentes.some((p) => p.indice === indice.value) ? etapa.value?.modulo : undefined
})

/** "14 PPM · 96% · 1:42", atualizado a cada tecla. */
const aoVivo = computed(() => {
  const dados = analisarSessao(ctx.value, eventos.value)
  const temPpm = dados.caracteres >= MIN_CARACTERES_PPM
  return [
    temPpm ? formatarPpm(dados.ppm) : '— PPM',
    eventos.value.length ? formatarPrecisao(dados.precisao) : '—%',
    formatarTempo(dados.duracaoMs),
  ].join(' · ')
})

/** Chegaram os módulos e as palavras. Sem a aula feita, vai para ela. */
function abrir() {
  novaRodada()
  if (etapa.value && !progresso.aulas[etapa.value.id]?.concluida) {
    router.replace({ name: 'aula', query: route.query })
    return false
  }
  return true
}

/**
 * Uma rodada tem QTD_ITENS_PADRAO itens (30, no config.ts do motor): palavras
 * reais e, para a tecla com pouca palavra (como o F no módulo 1), exercício motor.
 */
function novaRodada() {
  estado.value = progresso.aluno
  indice.value = moduloPedido(ctx.value.etapas, estado.value, route.query.modulo)
  rodada.value = progresso.treinosNoDia(etapa.value?.id ?? null, diaDoAluno(ctx.value)) + 1
  const palavras = palavrasLiberadas(vocabulario.value, liberadas.value)
  conteudo.value = gerarExercicio(ctx.value, estado.value, palavras, {
    teclas: liberadas.value,
  })
  eventos.value = []
  resultado.value = null
  chaveRodada.value++
}

/** A rodada terminou: o motor registra, e o progresso fica salvo neste navegador. */
function terminarRodada(todos: readonly Evento[]) {
  resultado.value = progresso.salvarSessao(ctx.value, todos, {
    tipo: 'treino',
    nivelAjuda: ajuda.value,
    indice: indice.value,
  })
  const palavras = conteudo.value.itens.filter((item) => item.tipo === 'palavra')
  progresso.lembrarPalavras(
    etapa.value!.id,
    palavras.map((item) => item.texto),
  )
}
</script>

<template>
  <div>
    <CabecalhoTreino
      :titulo="titulo"
      :gravando="gravando"
      :em-rodada="situacao === 'pronto' && !resultado"
      :comecou="eventos.length > 0"
      @alternar-pausa="area?.alternarPausa()"
    />

    <div class="treino">
      <p v-if="situacao === 'carregando'" class="explicacao" role="status">
        {{ TEXTOS.carregando }}
      </p>
      <AvisoApi v-else-if="situacao === 'erro'" @tentar="carregar" />
      <template v-else>
        <div class="barra">
          <span class="selo destaque">{{ TEXTOS.formato }}</span>
          <span class="selo">Rodada {{ rodada }}</span>
          <template v-if="!resultado">
            <span class="selo">{{ TEXTOS.ajuda }} {{ NOME_DA_AJUDA[ajuda] }}</span>
            <EscolhaMaos v-if="ajuda === 1" />
            <span class="ao-vivo">{{ aoVivo }}</span>
          </template>
        </div>

        <ResumoRodada
          v-if="resultado"
          :resultado="resultado"
          :config="ctx.config"
          :teste="teste === 'bloqueado' ? undefined : teste"
          :revisao="revisao"
          :proximo-dia="proximoDia(ctx, agora)"
          @mais-uma="novaRodada"
        />
        <AreaTreino
          v-else
          ref="area"
          :key="chaveRodada"
          :ctx="ctx"
          :conteudo="conteudo"
          :ajuda="ajuda"
          :liberadas="liberadas"
          @digitou="eventos = $event"
          @terminou="terminarRodada"
          @gravando="gravando = $event"
        />

        <div class="rodape">
          <p class="explicacao">{{ TEXTOS.explicacao }}</p>
          <template v-if="!resultado">
            <p v-if="teste === 'bloqueado'" class="explicacao">{{ TEXTOS.testeDepois }}</p>
            <BotaoAcao v-else-if="teste" :to="{ name: 'teste' }" variante="contorno">
              {{ TEXTOS.irProTeste }}
            </BotaoAcao>
          </template>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.treino {
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 1120px;
  margin: 0 auto;
  padding: 28px 32px;
}

.barra {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.selo {
  padding: 6px 12px;
  border-radius: 20px;
  background: var(--painel2);
  color: var(--texto2);
  font-weight: 700;
}

.selo.destaque {
  background: var(--roxo-fundo);
  color: var(--roxo);
}

.ao-vivo {
  margin-left: auto;
  color: var(--texto2);
  font-variant-numeric: tabular-nums;
}

.explicacao {
  margin: 0;
  color: var(--texto2);
  font-size: 14px;
  line-height: 1.5;
}

.rodape {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.rodape .explicacao:first-child {
  flex: 1 1 420px;
}

/* Tela baixa (notebook): texto, mãos e teclado precisam aparecer juntos */
@media (max-height: 840px) {
  .treino {
    gap: 12px;
    padding: 14px 32px;
  }
}
</style>

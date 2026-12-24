<script setup lang="ts">
// Teste de conclusão do módulo (tela 10 dos mockups): o único passo que aprova (RN03).
//
// Fica sempre liberado depois da aula, com três cuidados antes de começar:
//   - o teste de hoje já contou, e o módulo pede outros dias (RN15): explica que não adianta o
//     módulo e por quê, e deixa fazer mesmo assim;
//   - tecla que ainda não chegou na meta: avisa qual é e deixa ir mesmo assim;
//   - último teste não passou: primeiro uma rodada de treino (DEC-119).
// Não tem botão Pausar. Perdeu o foco, espera, e volta de onde parou sem mexer na nota.
import { computed, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'

import AvisoApi from '@/components/AvisoApi.vue'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CaixaAviso from '@/components/base/CaixaAviso.vue'
import ResultadoTeste from '@/components/resultado/ResultadoTeste.vue'
import EscolhaMaos from '@/components/teclado/EscolhaMaos.vue'
import AreaTreino from '@/components/treino/AreaTreino.vue'
import CabecalhoTreino from '@/components/treino/CabecalhoTreino.vue'
import { useAgora } from '@/composables/useAgora'
import { useCurso } from '@/composables/useCurso'
import { POR_QUE_OUTRO_DIA, proximoDia } from '@/curso/dias'
import { nomeSemDetalhe, situacaoDoModulo } from '@/curso/modulos'
import { palavrasLiberadas } from '@/curso/vocabulario'
import { formatarPpm, formatarPrecisao, formatarPrecisaoExata, NOME_DA_AJUDA } from '@/formatos'
import {
  avancoDaEtapa,
  diaDoAluno,
  gerarTeste,
  nivelDeAjudaNoTeste,
  nomeTecla,
  teclasAte,
  teclasInstaveis,
  type Conteudo,
  type Evento,
  type NivelAjuda,
  type ResultadoSessao,
} from '@/motor'
import type { RespostaDedo } from '@/progresso/formato'
import { useProgressoStore } from '@/stores/progresso'

// Emoji escritos como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  desistir: 'Desistir',
  jornada: 'Jornada',
  carregando: 'Montando o seu teste… \u23F3',
  valeNota: 'Agora vale nota',
  ajuda: 'Ajuda:',
  precisao: 'Precisão mínima',
  porTecla: 'Cada tecla do módulo',
  velocidade: 'Velocidade',
  semCobranca: 'sem cobrança',
  ajudaVale: 'Teclado na tela não reprova, mas o teste fica marcado como "com ajuda".',
  deixaDeValer: (modulo: number) => `No Módulo ${modulo} ele deixa de valer.`,
  ajudaNaoVale: 'Aqui o teste é sem teclado na tela. Se pedir ajuda, ele não vale.',
  pediuNaoVale:
    'Você pediu ajuda, então este teste não vai valer. Dá pra terminar como prática ou desistir e começar outro.',
  cedoTitulo: 'Dá pra fazer, mas ainda tá cedo',
  cedo: (teclas: string, meta: string) =>
    `Ainda não chegaram lá: ${teclas}. O teste cobra ${meta} em cada tecla, e mais um treino ajuda bastante.`,
  esperaTitulo: 'O teste de hoje já contou',
  espera: (dias: number, quando: string) =>
    `Este módulo pede testes em ${dias} dias diferentes, e o próximo que conta é ${quando}. ` +
    `Se fizer outro agora, ele mexe nas suas médias, mas não adianta o módulo. ${POR_QUE_OUTRO_DIA}`,
  treinarMais: 'Treinar mais um pouco',
  irMesmoAssim: 'Fazer o teste mesmo assim',
  treinoAntesTitulo: 'Primeiro, uma rodada de treino',
  treinoAntes:
    'O último teste não passou. Uma rodada já puxa as teclas mais fracas, e o teste libera de novo.',
  treinar: 'Fazer uma rodada de treino',
}

const router = useRouter()
const progresso = useProgressoStore()
const agora = useAgora()
const { situacao, ctx, vocabulario, carregar } = useCurso(abrir)

/** 'antes': o aviso (treino, dia ou teclas) · 'digitando' · 'fim': o resultado. */
const fase = ref<'antes' | 'digitando' | 'fim'>('antes')
/** O módulo do teste. Não muda no meio, nem se outra aba fechar o módulo. */
const indice = ref(0)
const etapa = computed(() => ctx.value.etapas[indice.value])

const nivel = ref<NivelAjuda>(1)
const pediuAjuda = ref(false)
/** Pediu ajuda ou fez o teste com o teclado na tela (doc 02, seção 10). */
const usouAjuda = computed(() => nivel.value <= 2 || pediuAjuda.value)

const chaveTeste = ref(0)
const conteudo = shallowRef<Conteudo>({ texto: '', itens: [] })
const feitos = ref(0)
const total = computed(() => [...conteudo.value.texto].length)
const resultado = shallowRef<ResultadoSessao | null>(null)
/** Quando o teste começou: é por aqui que a store acha ele para guardar a resposta do dedo. */
const iniciadaEm = ref('')
/** A resposta de "Você usou o dedo certo?". Marcou, salvou: não tem botão de enviar. */
const dedo = ref<RespostaDedo | null>(null)
const gravando = ref(false)

/** O que a ajuda faz com este teste. */
const notaDaAjuda = computed(() => {
  if (etapa.value?.semAjuda) return pediuAjuda.value ? TEXTOS.pediuNaoVale : TEXTOS.ajudaNaoVale
  const semAjuda = ctx.value.etapas.find((e, i) => i > indice.value && e.semAjuda)
  return semAjuda ? `${TEXTOS.ajudaVale} ${TEXTOS.deixaDeValer(semAjuda.modulo)}` : TEXTOS.ajudaVale
})

const titulo = computed(() => {
  if (!etapa.value) return 'Teste'
  if (fase.value === 'fim') return `Resultado · Teste do Módulo ${etapa.value.modulo}`
  return `Teste do ${nomeSemDetalhe(etapa.value)}`
})

/** O módulo seguinte, para o "próximo passo" de quem dominou este. */
const proximo = computed(() => {
  const seguinte = ctx.value.etapas[indice.value + 1]
  if (!seguinte) return undefined
  const situacao = situacaoDoModulo(ctx.value.etapas, progresso.aluno, indice.value + 1)
  return { etapa: seguinte, aberto: situacao === 'atual' }
})

const liberadas = computed(() => teclasAte(ctx.value, indice.value))
const instaveis = computed(() => teclasInstaveis(ctx.value, progresso.aluno, indice.value))
const metaPorTecla = computed(() => formatarPrecisaoExata(ctx.value.config.PRECISAO_POR_TECLA))
/** "S (88%), F (ainda não treinou)" */
const teclasCedo = computed(() =>
  instaveis.value
    .map((tecla) => {
      const metrica = progresso.aluno.unidades[tecla]
      const como = metrica ? formatarPrecisaoExata(metrica.precisao) : 'ainda não treinou'
      return `${nomeTecla(tecla)} (${como})`
    })
    .join(', '),
)
const bloqueado = computed(() => !!etapa.value && progresso.precisaTreinar(etapa.value.id))
const espera = computed(() => {
  if (!etapa.value) return false
  const aprovados = progresso.aluno.etapas[etapa.value.id]?.sessoesQualificadas ?? []
  return avancoDaEtapa(etapa.value, aprovados, diaDoAluno(ctx.value, agora.value)).esperaOutroDia
})

/** O aviso antes do teste, do que mais importa para o que menos importa. */
const aviso = computed(() => {
  if (bloqueado.value) return { titulo: TEXTOS.treinoAntesTitulo, texto: TEXTOS.treinoAntes }
  if (espera.value) {
    const quando = proximoDia(ctx.value, agora.value)
    return {
      titulo: TEXTOS.esperaTitulo,
      texto: TEXTOS.espera(etapa.value!.diasNecessarios, quando),
    }
  }
  return { titulo: TEXTOS.cedoTitulo, texto: TEXTOS.cedo(teclasCedo.value, metaPorTecla.value) }
})

/** Chegaram os módulos e as palavras: vê se há teste para fazer. */
function abrir() {
  indice.value = Math.min(progresso.aluno.etapaAtual, ctx.value.etapas.length - 1)
  // Módulo que ainda não abriu, ou curso concluído: não há teste
  if (situacaoDoModulo(ctx.value.etapas, progresso.aluno, indice.value) !== 'atual') {
    router.replace({ name: 'jornada' })
    return false
  }
  if (!progresso.aulas[etapa.value!.id]?.concluida) {
    router.replace({ name: 'aula' })
    return false
  }
  if (!bloqueado.value && !espera.value && instaveis.value.length === 0) comecar()
  return true
}

function comecar() {
  nivel.value = nivelDeAjudaNoTeste(ctx.value, progresso.aluno, indice.value)
  conteudo.value = gerarTeste(
    ctx.value,
    progresso.aluno,
    palavrasLiberadas(vocabulario.value, liberadas.value),
    { evitar: progresso.palavrasDoUltimoTreino(etapa.value!.id) }, // RN08
  )
  pediuAjuda.value = false
  feitos.value = 0
  resultado.value = null
  dedo.value = null
  chaveTeste.value++
  fase.value = 'digitando'
}

function digitou(eventos: readonly Evento[]) {
  feitos.value = eventos.filter((evento) => evento.digitado === evento.esperado).length
}

function terminar(eventos: readonly Evento[]) {
  resultado.value = progresso.salvarSessao(ctx.value, eventos, {
    tipo: 'teste',
    nivelAjuda: nivel.value,
    usouAjuda: usouAjuda.value,
    indice: indice.value,
  })
  iniciadaEm.value = progresso.sessoes[progresso.sessoes.length - 1]?.iniciadaEm ?? ''
  fase.value = 'fim'
}

function responderDedo(resposta: RespostaDedo | null) {
  dedo.value = resposta
  if (resposta) progresso.responderDedo(iniciadaEm.value, resposta)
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

      <ResultadoTeste
        v-else-if="fase === 'fim' && resultado && etapa"
        :resultado="resultado"
        :ctx="ctx"
        :etapa="etapa"
        :usou-ajuda="usouAjuda"
        :proximo="proximo"
        :dedo="dedo"
        @update:dedo="responderDedo"
        @outro-teste="comecar"
      />

      <CaixaAviso v-else-if="fase === 'antes'" :titulo="aviso.titulo" tag-titulo="h2">
        <template #icone>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l3 2M9 2h6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </template>
        {{ aviso.texto }}
        <template #acoes>
          <BotaoAcao :to="{ name: 'treino' }">
            {{ bloqueado ? TEXTOS.treinar : TEXTOS.treinarMais }}
          </BotaoAcao>
          <BotaoAcao v-if="!bloqueado" variante="secundario" @click="comecar">
            {{ TEXTOS.irMesmoAssim }}
          </BotaoAcao>
        </template>
      </CaixaAviso>

      <template v-else>
        <div class="barra">
          <span class="selo vale">{{ TEXTOS.valeNota }}</span>
          <span class="selo">{{ TEXTOS.ajuda }} {{ NOME_DA_AJUDA[nivel] }}</span>
          <EscolhaMaos v-if="nivel === 1" />
          <span class="contador">{{ feitos }} de {{ total }} caracteres</span>
        </div>
        <div
          class="trilho"
          role="progressbar"
          aria-label="Quanto do teste já foi"
          aria-valuemin="0"
          :aria-valuemax="total"
          :aria-valuenow="feitos"
        >
          <div :style="{ width: `${(100 * feitos) / total}%` }"></div>
        </div>

        <AreaTreino
          :key="chaveTeste"
          teste
          :ctx="ctx"
          :conteudo="conteudo"
          :ajuda="nivel"
          :liberadas="liberadas"
          @digitou="digitou"
          @terminou="terminar"
          @gravando="gravando = $event"
          @pediu-ajuda="pediuAjuda = true"
        />

        <dl v-if="etapa" class="regras">
          <div>
            <dt>{{ TEXTOS.precisao }}</dt>
            <dd>{{ formatarPrecisao(etapa.precisaoMin) }}</dd>
          </div>
          <div>
            <dt>{{ TEXTOS.porTecla }}</dt>
            <dd>{{ formatarPrecisao(ctx.config.PRECISAO_POR_TECLA) }} ou mais</dd>
          </div>
          <div>
            <dt>{{ TEXTOS.velocidade }}</dt>
            <dd>{{ etapa.metaPpm > 0 ? formatarPpm(etapa.metaPpm) : TEXTOS.semCobranca }}</dd>
          </div>
        </dl>
        <p class="nota">{{ notaDaAjuda }}</p>
      </template>
    </div>
  </div>
</template>

<style scoped>
.teste {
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

.vale {
  background: var(--aviso-fundo);
  color: var(--aviso);
}

.contador {
  margin-left: auto;
  color: var(--texto2);
  font-size: 14px;
  font-variant-numeric: tabular-nums;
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

.regras {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
  margin: 0;
}

.regras div {
  padding: 16px;
  border: 1px solid var(--borda);
  border-radius: 14px;
  background: var(--painel);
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

.nota {
  margin: 0;
  color: var(--texto2);
  font-size: 13px;
  line-height: 1.5;
}

/* Tela baixa (notebook): texto, mãos e teclado precisam aparecer juntos */
@media (max-height: 840px) {
  .teste {
    gap: 10px;
    padding: 10px 32px;
  }

  .trilho {
    height: 4px;
  }
}
</style>

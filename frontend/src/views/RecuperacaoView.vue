<script setup lang="ts">
// Recuperação de quem reprovou (doc 01, seção 13): um treino curto, feito só em cima das teclas
// fracas, sem refazer o módulo. No teste, é o segundo passo da volta, depois de uma rodada de
// treino (DEC-034). Na revisão, ela é a própria rodada.
//
// É uma rodada só, com três partes seguidas: as vizinhas, a outra mão e palavras reais. O teclado
// volta nas duas primeiras e sai nas palavras, porque o próximo passo é sem ele. Para o motor é
// um treino como os outros: mexe nas médias e nunca aprova (DEC-010).
//
// O endereço pode pedir um módulo já dominado (?modulo=5), que é o caso da revisão.
import { computed, ref, shallowRef, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AvisoApi from '@/components/AvisoApi.vue'
import EscolhaMaos from '@/components/teclado/EscolhaMaos.vue'
import AreaTreino from '@/components/treino/AreaTreino.vue'
import CabecalhoTreino from '@/components/treino/CabecalhoTreino.vue'
import ResumoRodada from '@/components/treino/ResumoRodada.vue'
import { useCurso } from '@/composables/useCurso'
import { useProximoPasso } from '@/composables/useProximoPasso'
import { moduloPedido } from '@/curso/modulos'
import { numerosAoVivo } from '@/curso/numeros'
import { NOME_DA_PARTE, tituloDaRecuperacao, trechosDaRecuperacao } from '@/curso/recuperacao'
import { palavrasLiberadas } from '@/curso/vocabulario'
import { NOME_DA_AJUDA } from '@/formatos'
import {
  gerarRecuperacao,
  teclasAte,
  type Conteudo,
  type Evento,
  type ResultadoSessao,
} from '@/motor'
import { useProgressoStore } from '@/stores/progresso'

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  titulo: 'Recuperação',
  carregando: 'Montando a sua recuperação… \u23F3',
  partes: 'Partes da recuperação',
  feita: 'feita',
  ajuda: 'Ajuda:',
  explicacao: 'Feita sob medida pra você: só com o que tá te travando.',
  testeLibera: 'No fim dela, o teste libera de novo.',
  revisaoLibera: 'No fim dela, a revisão libera de novo.',
}

const route = useRoute()
const router = useRouter()
const progresso = useProgressoStore()
const { situacao, ctx, vocabulario, carregar } = useCurso(abrir)

const indice = ref(0)
const etapa = computed(() => ctx.value.etapas[indice.value])
const { caminho, fracas, teste, revisao, quando } = useProximoPasso(ctx, indice)

/** As teclas desta recuperação. Não mudam no meio, nem se outra aba salvar alguma coisa. */
const alvos = shallowRef<readonly string[]>([])
const conteudo = shallowRef<Conteudo>({ texto: '', itens: [] })
const eventos = shallowRef<readonly Evento[]>([])
/** Preenchido no fim: troca a área de treino pelo resumo. */
const resultado = shallowRef<ResultadoSessao | null>(null)
const gravando = ref(false)
const area = useTemplateRef('area')

const liberadas = computed(() => teclasAte(ctx.value, indice.value))
const titulo = computed(() =>
  alvos.value.length > 0 ? tituloDaRecuperacao(alvos.value) : TEXTOS.titulo,
)
const aoVivo = computed(() => numerosAoVivo(ctx.value, eventos.value))

const trechos = computed(() => trechosDaRecuperacao(conteudo.value))
/** Em que parte o cursor está. Terminou o texto: continua na última. */
const parteAtual = computed(() => {
  const feitos = eventos.value.filter((evento) => evento.digitado === evento.esperado).length
  return trechos.value.findIndex((trecho) => feitos < trecho.fim)
})
const ajuda = computed(() => {
  const { exercicio, palavras } = ctx.value.config.AJUDA_NA_RECUPERACAO
  return trechos.value[parteAtual.value]?.parte === 'palavras' ? palavras : exercicio
})

const explicacao = computed(() => {
  if (caminho.value.length > 0) return `${TEXTOS.explicacao} ${TEXTOS.testeLibera}`
  if (revisao.value) return `${TEXTOS.explicacao} ${TEXTOS.revisaoLibera}`
  return TEXTOS.explicacao
})

/**
 * Chegaram os módulos e as palavras. Sem tecla fraca não há o que recuperar, e quem reprovou
 * primeiro faz a rodada de treino: nos dois casos, vai para o treino (que cuida da aula, P05).
 */
function abrir() {
  indice.value = moduloPedido(ctx.value.etapas, progresso.aluno, route.query.modulo)
  const aulaFeita = etapa.value && progresso.aulas[etapa.value.id]?.concluida
  if (!aulaFeita || fracas.value.length === 0 || caminho.value[0] === 'treino') {
    irProTreino()
    return false
  }
  alvos.value = fracas.value
  conteudo.value = gerarRecuperacao(
    ctx.value,
    palavrasLiberadas(vocabulario.value, liberadas.value),
    { alvos: alvos.value, teclas: liberadas.value },
  )
  return true
}

function irProTreino() {
  router.replace({ name: 'treino', query: route.query })
}

/** Terminou: o motor registra, e o teste (ou a revisão) libera. */
function terminar(todos: readonly Evento[]) {
  resultado.value = progresso.salvarSessao(ctx.value, todos, {
    tipo: 'recuperacao',
    nivelAjuda: ctx.value.config.AJUDA_NA_RECUPERACAO.exercicio,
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

    <div class="recuperacao">
      <p v-if="situacao === 'carregando'" class="explicacao" role="status">
        {{ TEXTOS.carregando }}
      </p>
      <AvisoApi v-else-if="situacao === 'erro'" @tentar="carregar" />
      <ResumoRodada
        v-else-if="resultado"
        recuperou
        :resultado="resultado"
        :config="ctx.config"
        :teste="teste === 'bloqueado' ? undefined : teste"
        :revisao="revisao"
        :proximo-dia="quando"
        @mais-uma="irProTreino"
      />
      <template v-else>
        <div class="barra">
          <ol class="partes" :aria-label="TEXTOS.partes">
            <li
              v-for="({ parte }, i) in trechos"
              :key="parte"
              :class="{ feita: i < parteAtual, atual: i === parteAtual }"
              :aria-current="i === parteAtual ? 'step' : undefined"
            >
              {{ i + 1 }} · {{ NOME_DA_PARTE[parte] }}
              <template v-if="i < parteAtual">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="3"
                  aria-hidden="true"
                >
                  <path d="M5 12l5 5 9-10" />
                </svg>
                <span class="so-leitor">{{ TEXTOS.feita }}</span>
              </template>
            </li>
          </ol>
          <span class="selo">{{ TEXTOS.ajuda }} {{ NOME_DA_AJUDA[ajuda] }}</span>
          <EscolhaMaos v-if="ajuda === 1" />
          <span class="ao-vivo">{{ aoVivo }}</span>
        </div>
        <AreaTreino
          ref="area"
          :ctx="ctx"
          :conteudo="conteudo"
          :ajuda="ajuda"
          :liberadas="liberadas"
          @digitou="eventos = $event"
          @terminou="terminar"
          @gravando="gravando = $event"
        />
        <p class="explicacao">{{ explicacao }}</p>
      </template>
    </div>
  </div>
</template>

<style scoped>
.recuperacao {
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 1120px;
  margin: 0 auto;
  padding: 28px 32px;
}

.barra,
.partes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.partes {
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.partes li,
.selo {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 20px;
  background: var(--painel2);
  color: var(--texto2);
  font-weight: 700;
}

.partes .atual {
  background: var(--roxo-botao);
  color: var(--texto-no-roxo);
}

.partes .feita {
  background: var(--sucesso-fundo);
  color: var(--sucesso);
}

svg {
  width: 14px;
  height: 14px;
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

/* Tela baixa (notebook): texto, mãos e teclado precisam aparecer juntos */
@media (max-height: 840px) {
  .recuperacao {
    gap: 12px;
    padding: 14px 32px;
  }
}
</style>

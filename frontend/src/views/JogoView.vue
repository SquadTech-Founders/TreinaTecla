<script setup lang="ts">
// Um jogo: primeiro a escolha do modo (/jogos/caca-letras) e depois a partida (?modo=relampago), com o
// cabeçalho, a área, o que salvar e o resumo. O jogo vem da rota. Modo que não existe ou que ainda não
// abre cai na escolha, que explica.
//
// Para o motor é um treino: mexe nas médias e nunca aprova (DEC-010). Também não conta no caminho de
// quem reprovou, nem libera a revisão. Fechou no meio: a partida não conta, como uma rodada.
//
// Sem nenhuma aula feita, volta para a tela Jogos, que explica.
import { computed, ref, shallowRef, useTemplateRef, watch, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AvisoApi from '@/components/AvisoApi.vue'
import AreaJogo from '@/components/jogos/AreaJogo.vue'
import CacaLetras from '@/components/jogos/CacaLetras.vue'
import ChuvaPalavras from '@/components/jogos/ChuvaPalavras.vue'
import EscolhaDoModo from '@/components/jogos/EscolhaDoModo.vue'
import ResumoJogo from '@/components/jogos/ResumoJogo.vue'
import TorrePrecisao from '@/components/jogos/TorrePrecisao.vue'
import CabecalhoTreino from '@/components/treino/CabecalhoTreino.vue'
import { useCurso } from '@/composables/useCurso'
import { indiceEnsinado } from '@/curso/mapa'
import { palavrasLiberadas } from '@/curso/vocabulario'
import { JOGOS, modoAberto, recordeDe } from '@/jogos/catalogo'
import type { IdDoJogo, MotivoDoFim, Partida, PedidoDeConteudo, Placar } from '@/jogos/tipos'
import { teclasAte, type ItemConteudo, type ResultadoSessao } from '@/motor'
import { useProgressoStore } from '@/stores/progresso'

const props = defineProps<{ id: IdDoJogo }>()

/** O desenho de cada jogo. Recebe o ctx, as regras do modo e a partida. */
const DESENHOS: Record<IdDoJogo, Component> = {
  'caca-letras': CacaLetras,
  'chuva-palavras': ChuvaPalavras,
  'torre-precisao': TorrePrecisao,
}

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  carregando: 'Montando a partida… \u23F3',
  relogio: 'O tempo começa na primeira tecla e para quando você pausa.',
  anel: 'O anel é o tempo da letra. Acabou? Sem drama: só não ganha os pontos.',
  extra: 'Conta na meta do dia · alimenta o seu mapa de calor',
}

const route = useRoute()
const router = useRouter()
const progresso = useProgressoStore()
const { situacao, ctx, vocabulario, carregar } = useCurso(() => true)

const jogo = JOGOS.find((item) => item.id === props.id)!
/** Até qual módulo as teclas já foram ensinadas. -1 = ainda não carregou, ou nenhum. */
const indice = ref(-1)
/** O que a pessoa já aprendeu: diz quais modos abrem e de onde sai o conteúdo. */
const aprendido = computed((): PedidoDeConteudo => {
  const teclas = indice.value < 0 ? [] : teclasAte(ctx.value, indice.value)
  return {
    ctx: ctx.value,
    aluno: progresso.aluno,
    teclas,
    palavras: palavrasLiberadas(vocabulario.value, teclas),
  }
})
const modo = computed(() => jogo.modos.find(({ endereco }) => endereco === route.query.modo))
/** null = ainda não abriu. Um pedido novo é uma partida nova. */
const pedido = shallowRef<PedidoDeConteudo | null>(null)
/** O começo da partida anterior: a próxima não abre com as mesmas palavras. */
let comecoAnterior: readonly ItemConteudo[] = []
const gravando = ref(false)
const comecou = ref(false)
/** Preenchido no fim: troca a área pelo resumo. */
const fim = shallowRef<{
  motivo: MotivoDoFim
  placar: Placar
  resultado: ResultadoSessao
  recordeAntes: number | null
} | null>(null)
const area = useTemplateRef('area')
/** O que explicar do relógio, conforme o que o modo tem. */
const rodape = computed(() => {
  if (modo.value?.rodape) return modo.value.rodape
  const inicio = modo.value?.regras.comecar(ctx.value, progresso.aluno)
  if (!inicio || inicio.limiteMs === null) return null
  return inicio.prazoMs === null ? TEXTOS.relogio : TEXTOS.anel
})
const emPartida = computed(() => pedido.value !== null && fim.value === null)

const titulo = computed(() =>
  pedido.value && modo.value ? `${jogo.nome} · ${modo.value.nome}` : jogo.nome,
)

// Escolher um modo e voltar para a escolha só mudam o endereço: a tela é a mesma
watch([situacao, modo], ([agora]) => {
  if (agora !== 'pronto') return
  indice.value = indiceEnsinado(ctx.value.etapas, progresso.aluno, progresso.aulas)
  if (indice.value < 0) void router.replace({ name: 'jogos' })
  else if (modo.value && modoAberto(modo.value, aprendido.value)) novaPartida()
  else pedido.value = null
})

function novaPartida() {
  pedido.value = { ...aprendido.value, anteriores: comecoAnterior }
  comecou.value = false
  fim.value = null
}

function terminar(partida: Partida) {
  const { digitacao, placar, itens } = partida
  comecoAnterior = itens.slice(0, ctx.value.config.JOGO_SEM_REPETIR)
  const { regras } = modo.value!
  const recordeAntes = recordeDe(progresso.sessoes, regras.id)
  const resultado = progresso.salvarSessao(ctx.value, digitacao.eventos, {
    tipo: 'jogo',
    nivelAjuda: 4, // sem teclado na tela, com a dica do dedo depois de errar seguido
    indice: indice.value,
    jogo: { id: regras.id, pontos: placar.pontos },
    letrasSoltas: regras.letrasSoltas,
  })
  fim.value = { motivo: regras.fim(ctx.value, partida)!, placar, resultado, recordeAntes }
}
</script>

<template>
  <div>
    <CabecalhoTreino
      :titulo="titulo"
      :saida="pedido ? jogo.id : 'jogos'"
      :gravando="gravando"
      :em-rodada="emPartida"
      :comecou="comecou"
      @alternar-pausa="area?.alternarPausa()"
    />
    <div class="tela">
      <AvisoApi v-if="situacao === 'erro'" @tentar="carregar" />
      <p v-else-if="indice < 0" role="status">{{ TEXTOS.carregando }}</p>
      <EscolhaDoModo v-else-if="!pedido || !modo" :jogo="jogo" :pedido="aprendido" />
      <ResumoJogo
        v-else-if="fim"
        :config="ctx.config"
        :jogo="jogo.id"
        :com-palavras="modo.regras.numeros.includes('palavras')"
        v-bind="fim"
        @de-novo="novaPartida"
      />
      <template v-else>
        <AreaJogo
          :key="modo.endereco"
          ref="area"
          v-slot="{ partida }"
          :jogo="modo.regras"
          :pedido="pedido"
          @comecou="comecou = true"
          @gravando="gravando = $event"
          @terminou="terminar"
        >
          <component :is="DESENHOS[id]" :ctx="ctx" :jogo="modo.regras" :partida="partida" />
        </AreaJogo>
        <div class="rodape">
          <p v-if="rodape">{{ rodape }}</p>
          <p>{{ TEXTOS.extra }}</p>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.tela {
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 1120px;
  margin: 0 auto;
  padding: 28px 32px;
}

p {
  margin: 0;
  color: var(--texto2);
  font-size: 14px;
  line-height: 1.5;
}

.rodape {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px 12px;
}

@media (max-height: 840px) {
  .tela {
    gap: 12px;
    padding: 14px 32px;
  }
}
</style>

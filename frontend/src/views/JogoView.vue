<script setup lang="ts">
// Uma partida de qualquer jogo (/jogos/caca-letras): o cabeçalho, a área, o que salvar e o resumo. O
// jogo vem da rota.
//
// Para o motor é um treino: mexe nas médias e nunca aprova (DEC-010). Também não conta no caminho de
// quem reprovou, nem libera a revisão. Fechou no meio: a partida não conta, como uma rodada.
//
// Sem nenhuma aula feita, volta para a tela Jogos, que explica.
import { computed, ref, shallowRef, useTemplateRef, watch, type Component } from 'vue'
import { useRouter } from 'vue-router'

import AvisoApi from '@/components/AvisoApi.vue'
import AreaJogo from '@/components/jogos/AreaJogo.vue'
import CacaLetras from '@/components/jogos/CacaLetras.vue'
import ResumoJogo from '@/components/jogos/ResumoJogo.vue'
import CabecalhoTreino from '@/components/treino/CabecalhoTreino.vue'
import { useModulos } from '@/composables/useModulos'
import { indiceEnsinado } from '@/curso/mapa'
import { JOGOS, recordeDe } from '@/jogos/catalogo'
import type { PedidoInicial } from '@/jogos/partida'
import type { IdDoJogo, Partida, Placar } from '@/jogos/tipos'
import { teclasAte, type ResultadoSessao } from '@/motor'
import { useProgressoStore } from '@/stores/progresso'

const props = defineProps<{ id: IdDoJogo }>()

/** O desenho de cada jogo. Recebe o ctx e a partida. */
const DESENHOS: Partial<Record<IdDoJogo, Component>> = { 'caca-letras': CacaLetras }

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  carregando: 'Montando a partida… \u23F3',
  relogio: 'O tempo começa na primeira tecla e para quando você pausa.',
  extra: 'Conta na meta do dia · alimenta o seu mapa de calor',
}

const router = useRouter()
const progresso = useProgressoStore()
const { situacao, ctx, carregar } = useModulos()

const jogo = JOGOS.find((item) => item.id === props.id)!
const indice = ref(0)
/** null = ainda não abriu. Um pedido novo é uma partida nova. */
const pedido = shallowRef<PedidoInicial | null>(null)
const gravando = ref(false)
const comecou = ref(false)
/** Preenchido no fim: troca a área pelo resumo. */
const fim = shallowRef<{
  placar: Placar
  resultado: ResultadoSessao
  recordeAntes: number | null
} | null>(null)
const area = useTemplateRef('area')
const emPartida = computed(() => pedido.value !== null && fim.value === null)

watch(situacao, (agora) => {
  if (agora !== 'pronto') return
  indice.value = indiceEnsinado(ctx.value.etapas, progresso.aluno, progresso.aulas)
  if (indice.value < 0 || !jogo.regras) void router.replace({ name: 'jogos' })
  else novaPartida()
})

function novaPartida() {
  pedido.value = {
    ctx: ctx.value,
    aluno: progresso.aluno,
    teclas: teclasAte(ctx.value, indice.value),
  }
  comecou.value = false
  fim.value = null
}

function terminar({ digitacao, placar }: Partida) {
  const recordeAntes = recordeDe(progresso.sessoes, props.id)
  const resultado = progresso.salvarSessao(ctx.value, digitacao.eventos, {
    tipo: 'jogo',
    nivelAjuda: 4, // sem teclado na tela, com a dica do dedo depois de errar seguido
    indice: indice.value,
    jogo: { id: props.id, pontos: placar.pontos },
    letrasSoltas: jogo.regras!.letrasSoltas,
  })
  fim.value = { placar, resultado, recordeAntes }
}
</script>

<template>
  <div>
    <CabecalhoTreino
      :titulo="jogo.nome"
      saida="jogos"
      :gravando="gravando"
      :em-rodada="emPartida"
      :comecou="comecou"
      @alternar-pausa="area?.alternarPausa()"
    />
    <div class="tela">
      <AvisoApi v-if="situacao === 'erro'" @tentar="carregar" />
      <p v-else-if="!pedido || !jogo.regras" role="status">{{ TEXTOS.carregando }}</p>
      <ResumoJogo v-else-if="fim" :config="ctx.config" v-bind="fim" @de-novo="novaPartida" />
      <template v-else>
        <AreaJogo
          ref="area"
          v-slot="{ partida }"
          :jogo="jogo.regras"
          :pedido="pedido"
          @comecou="comecou = true"
          @gravando="gravando = $event"
          @terminou="terminar"
        >
          <component :is="DESENHOS[id]" :ctx="ctx" :partida="partida" />
        </AreaJogo>
        <div class="rodape">
          <p>{{ TEXTOS.relogio }}</p>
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

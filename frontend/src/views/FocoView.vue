<script setup lang="ts">
// Treino de uma tecla só, a que a pessoa escolheu no mapa de calor (/foco?tecla=k): uma rodada
// curta, só de exercício, com ela em todos os itens (DEC-293).
//
// Para o motor é um treino: mexe nas médias e nunca aprova (DEC-010). Também não conta no caminho
// de quem reprovou, nem libera a revisão (DEC-294).
//
// Sem tecla no endereço, com uma que ainda não foi ensinada ou com o espaço: volta para o mapa.
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AvisoApi from '@/components/AvisoApi.vue'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import EscolhaMaos from '@/components/teclado/EscolhaMaos.vue'
import AreaTreino from '@/components/treino/AreaTreino.vue'
import CabecalhoTreino from '@/components/treino/CabecalhoTreino.vue'
import ResumoFoco from '@/components/treino/ResumoFoco.vue'
import { useModulos } from '@/composables/useModulos'
import { indiceEnsinado } from '@/curso/mapa'
import { numerosAoVivo } from '@/curso/numeros'
import { NOME_DA_AJUDA } from '@/formatos'
import {
  gerarFoco,
  nivelDeAjudaDaTecla,
  nomeTecla,
  teclasAte,
  type Conteudo,
  type Evento,
  type NivelAjuda,
  type ResultadoSessao,
} from '@/motor'
import { useProgressoStore } from '@/stores/progresso'

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  carregando: 'Montando o seu treino… \u23F3',
  formato: 'Formato: uma tecla só',
  ajuda: 'Ajuda:',
  explicacao: (nome: string) =>
    `Só exercício com o ${nome}, alternando com as outras teclas. É um extra: não aprova módulo nem conta no caminho pro teste.`,
  voltar: 'Voltar pro mapa de calor',
}

const route = useRoute()
const router = useRouter()
const progresso = useProgressoStore()
const { situacao, ctx, carregar } = useModulos()

/** A tecla da rodada. Vazio = ainda não abriu. */
const alvo = ref('')
const indice = ref(0)
const liberadas = shallowRef<readonly string[]>([])
/** Só muda entre uma rodada e outra: o teclado nunca some no meio. */
const ajuda = ref<NivelAjuda>(1)

const conteudo = shallowRef<Conteudo>({ texto: '', itens: [] })
const eventos = shallowRef<readonly Evento[]>([])
/** Preenchido no fim da rodada: troca a área de treino pelo resumo. */
const resultado = shallowRef<ResultadoSessao | null>(null)
const gravando = ref(false)
const area = useTemplateRef('area')

const nome = computed(() => nomeTecla(alvo.value))
const titulo = computed(() => (alvo.value ? `Treino do ${nome.value}` : 'Treino'))
const aoVivo = computed(() => numerosAoVivo(ctx.value, eventos.value))
const mapa = computed(() => ({ name: 'mapa-de-calor', query: { tecla: alvo.value } }))

/** Chegaram os módulos: confere a tecla do endereço e monta a primeira rodada. */
watch(situacao, (agora) => {
  if (agora !== 'pronto') return
  indice.value = indiceEnsinado(ctx.value.etapas, progresso.aluno, progresso.aulas)
  liberadas.value = teclasAte(ctx.value, indice.value)
  const pedida = liberadas.value.find((tecla) => tecla !== ' ' && tecla === route.query.tecla)
  if (!pedida) {
    void router.replace({ name: 'mapa-de-calor' })
    return
  }
  alvo.value = pedida
  novaRodada()
})

function novaRodada() {
  ajuda.value = nivelDeAjudaDaTecla(ctx.value, progresso.aluno, alvo.value)
  conteudo.value = gerarFoco(ctx.value, { alvo: alvo.value, teclas: liberadas.value })
  eventos.value = []
  resultado.value = null
}

function terminarRodada(todos: readonly Evento[]) {
  resultado.value = progresso.salvarSessao(ctx.value, todos, {
    tipo: 'foco',
    nivelAjuda: ajuda.value,
    indice: indice.value,
  })
}
</script>

<template>
  <div>
    <CabecalhoTreino
      :titulo="titulo"
      :gravando="gravando"
      :em-rodada="alvo !== '' && !resultado"
      :comecou="eventos.length > 0"
      @alternar-pausa="area?.alternarPausa()"
    />

    <div class="foco">
      <AvisoApi v-if="situacao === 'erro'" @tentar="carregar" />
      <p v-else-if="!alvo" class="explicacao" role="status">{{ TEXTOS.carregando }}</p>
      <ResumoFoco
        v-else-if="resultado"
        :ctx="ctx"
        :tecla="alvo"
        :resultado="resultado"
        :mapa="mapa"
        @mais-uma="novaRodada"
      />
      <template v-else>
        <div class="barra">
          <span class="selo destaque">{{ TEXTOS.formato }}</span>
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
          @terminou="terminarRodada"
          @gravando="gravando = $event"
        />
        <div class="rodape">
          <p class="explicacao">{{ TEXTOS.explicacao(nome) }}</p>
          <BotaoAcao :to="mapa" variante="contorno">{{ TEXTOS.voltar }}</BotaoAcao>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.foco {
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
  color: var(--roxo-texto);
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
  .foco {
    gap: 12px;
    padding: 14px 32px;
  }
}
</style>
